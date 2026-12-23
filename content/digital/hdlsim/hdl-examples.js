/* HDL simulator example library: each example has a design and a
   testbench in VHDL and in Verilog, written to behave the same way.
   Generated from separate source files and checked against GHDL and
   Icarus Verilog. */
(function () {
  'use strict';
  const H = EL.hdl;
  H.examples = [
    {
      id: "gates",
      title: "AND and OR gates",
      about: "Two gates and a testbench that applies all four input combinations.",
      time: 50,
      vhdl: {
        design: `-- Two basic gates side by side
library ieee;
use ieee.std_logic_1164.all;

entity gates is
  port (
    a, b  : in  std_logic;
    y_and : out std_logic;
    y_or  : out std_logic
  );
end entity gates;

architecture rtl of gates is
begin
  y_and <= a and b;
  y_or  <= a or b;
end architecture rtl;
`,
        tb: `-- Testbench: applies all four input combinations
library ieee;
use ieee.std_logic_1164.all;

entity gates_tb is
end entity gates_tb;   -- a testbench has no ports

architecture sim of gates_tb is
  signal a, b, y_and, y_or : std_logic;
begin
  -- the design under test (DUT)
  dut: entity work.gates
    port map (a => a, b => b, y_and => y_and, y_or => y_or);

  stimulus: process
  begin
    a <= '0'; b <= '0'; wait for 10 ns;
    a <= '0'; b <= '1'; wait for 10 ns;
    a <= '1'; b <= '0'; wait for 10 ns;
    a <= '1'; b <= '1'; wait for 10 ns;
    report "All four input combinations applied.";
    wait;   -- nothing more to do: wait forever
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// Two basic gates side by side
module gates (
  input  wire a,
  input  wire b,
  output wire y_and,
  output wire y_or
);
  assign y_and = a & b;
  assign y_or  = a | b;
endmodule
`,
        tb: `// Testbench: applies all four input combinations
\`timescale 1ns/1ps
module gates_tb;       // a testbench has no ports
  reg  a, b;
  wire y_and, y_or;

  // the design under test (DUT)
  gates dut (.a(a), .b(b), .y_and(y_and), .y_or(y_or));

  initial begin
    a = 0; b = 0; #10;
    a = 0; b = 1; #10;
    a = 1; b = 0; #10;
    a = 1; b = 1; #10;
    $display("All four input combinations applied.");
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "mux4",
      title: "4-to-1 multiplexer",
      about: "A multiplexer and a self-checking testbench that loops over every select value.",
      time: 100,
      vhdl: {
        design: `-- 4-to-1 multiplexer: sel picks one of four data bits
library ieee;
use ieee.std_logic_1164.all;

entity mux4 is
  port (
    d   : in  std_logic_vector(3 downto 0);
    sel : in  std_logic_vector(1 downto 0);
    y   : out std_logic
  );
end entity mux4;

architecture rtl of mux4 is
begin
  with sel select
    y <= d(0) when "00",
         d(1) when "01",
         d(2) when "10",
         d(3) when others;
end architecture rtl;
`,
        tb: `-- Self-checking testbench for the 4-to-1 multiplexer
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity mux4_tb is
end entity mux4_tb;

architecture sim of mux4_tb is
  signal d   : std_logic_vector(3 downto 0);
  signal sel : std_logic_vector(1 downto 0);
  signal y   : std_logic;
begin
  dut: entity work.mux4 port map (d => d, sel => sel, y => y);

  stimulus: process
    variable errors : integer := 0;
  begin
    for pass in 0 to 1 loop
      if pass = 0 then
        d <= "1010";
      else
        d <= "0110";
      end if;
      for s in 0 to 3 loop
        sel <= std_logic_vector(to_unsigned(s, 2));
        wait for 10 ns;
        -- the output must equal the selected data bit
        if y /= d(s) then
          report "FAIL: wrong output for sel = "
            & integer'image(s) severity error;
          errors := errors + 1;
        end if;
      end loop;
    end loop;
    report "Mux test done: " & integer'image(errors)
      & " errors";
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// 4-to-1 multiplexer: sel picks one of four data bits
module mux4 (
  input  wire [3:0] d,
  input  wire [1:0] sel,
  output reg        y
);
  always @(*) begin
    case (sel)
      2'b00:   y = d[0];
      2'b01:   y = d[1];
      2'b10:   y = d[2];
      default: y = d[3];
    endcase
  end
endmodule
`,
        tb: `// Self-checking testbench for the 4-to-1 multiplexer
\`timescale 1ns/1ps
module mux4_tb;
  reg  [3:0] d;
  reg  [1:0] sel;
  wire       y;
  integer    pass, s;
  integer    errors = 0;

  mux4 dut (.d(d), .sel(sel), .y(y));

  initial begin
    for (pass = 0; pass < 2; pass = pass + 1) begin
      d = (pass == 0) ? 4'b1010 : 4'b0110;
      for (s = 0; s < 4; s = s + 1) begin
        sel = s;
        #10;
        // the output must equal the selected data bit
        if (y !== d[s]) begin
          $display("FAIL: wrong output for sel = %0d", s);
          errors = errors + 1;
        end
      end
    end
    $display("Mux test done: %0d errors", errors);
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "adder4",
      title: "4-bit adder",
      about: "A ripple-carry adder tested exhaustively: all 512 input combinations, checked automatically.",
      time: 5200,
      radix: {"a":"unsigned","b":"unsigned","sum":"unsigned"},
      vhdl: {
        design: `-- 4-bit ripple-carry adder built from a loop
library ieee;
use ieee.std_logic_1164.all;

entity adder4 is
  port (
    a, b : in  std_logic_vector(3 downto 0);
    cin  : in  std_logic;
    sum  : out std_logic_vector(3 downto 0);
    cout : out std_logic
  );
end entity adder4;

architecture rtl of adder4 is
begin
  process (a, b, cin)
    variable c : std_logic;   -- carry between the stages
  begin
    c := cin;
    for i in 0 to 3 loop
      sum(i) <= a(i) xor b(i) xor c;
      c := (a(i) and b(i)) or (c and (a(i) xor b(i)));
    end loop;
    cout <= c;
  end process;
end architecture rtl;
`,
        tb: `-- Exhaustive, self-checking testbench: all 512 inputs
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity adder4_tb is
end entity adder4_tb;

architecture sim of adder4_tb is
  signal a, b, sum : std_logic_vector(3 downto 0);
  signal cin, cout : std_logic;
begin
  dut: entity work.adder4
    port map (a => a, b => b, cin => cin,
              sum => sum, cout => cout);

  stimulus: process
    variable got, errors : integer := 0;
  begin
    for c in 0 to 1 loop
      for i in 0 to 15 loop
        for j in 0 to 15 loop
          a <= std_logic_vector(to_unsigned(i, 4));
          b <= std_logic_vector(to_unsigned(j, 4));
          if c = 1 then cin <= '1'; else cin <= '0'; end if;
          wait for 10 ns;
          got := to_integer(unsigned(cout & sum));
          if got /= i + j + c then
            report "FAIL: " & integer'image(i) & " + "
              & integer'image(j) & " + " & integer'image(c)
              & " gave " & integer'image(got) severity error;
            errors := errors + 1;
          end if;
        end loop;
      end loop;
    end loop;
    report "512 vectors tested, " & integer'image(errors)
      & " errors";
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// 4-bit ripple-carry adder built from a loop
module adder4 (
  input  wire [3:0] a,
  input  wire [3:0] b,
  input  wire       cin,
  output reg  [3:0] sum,
  output reg        cout
);
  reg c;            // carry between the stages
  integer i;

  always @(*) begin
    c = cin;
    for (i = 0; i < 4; i = i + 1) begin
      sum[i] = a[i] ^ b[i] ^ c;
      c = (a[i] & b[i]) | (c & (a[i] ^ b[i]));
    end
    cout = c;
  end
endmodule
`,
        tb: `// Exhaustive, self-checking testbench: all 512 inputs
\`timescale 1ns/1ps
module adder4_tb;
  reg  [3:0] a, b;
  reg        cin;
  wire [3:0] sum;
  wire       cout;
  integer    c, i, j;
  integer    errors = 0;

  adder4 dut (.a(a), .b(b), .cin(cin),
              .sum(sum), .cout(cout));

  initial begin
    for (c = 0; c < 2; c = c + 1)
      for (i = 0; i < 16; i = i + 1)
        for (j = 0; j < 16; j = j + 1) begin
          a = i; b = j; cin = c;
          #10;
          if ({cout, sum} !== i + j + c) begin
            $display("FAIL: %0d + %0d + %0d gave %0d",
                     i, j, c, {cout, sum});
            errors = errors + 1;
          end
        end
    $display("512 vectors tested, %0d errors", errors);
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "dff",
      title: "D flip-flop with reset",
      about: "A flip-flop with a synchronous reset, a clock generator and checks between clock edges.",
      time: 100,
      vhdl: {
        design: `-- D flip-flop with a synchronous reset
library ieee;
use ieee.std_logic_1164.all;

entity dff is
  port (
    clk : in  std_logic;
    rst : in  std_logic;   -- active high, acts on a clock edge
    d   : in  std_logic;
    q   : out std_logic
  );
end entity dff;

architecture rtl of dff is
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        q <= '0';
      else
        q <= d;
      end if;
    end if;
  end process;
end architecture rtl;
`,
        tb: `-- Testbench with a clock generator and checks
library ieee;
use ieee.std_logic_1164.all;

entity dff_tb is
end entity dff_tb;

architecture sim of dff_tb is
  signal clk     : std_logic := '0';
  signal rst, d  : std_logic := '0';
  signal q       : std_logic;
  signal running : boolean := true;
begin
  dut: entity work.dff
    port map (clk => clk, rst => rst, d => d, q => q);

  -- 100 MHz clock: 5 ns low, 5 ns high, rising at 5, 15, 25 ns
  clk <= not clk after 5 ns when running else '0';

  -- inputs change only on multiples of 10 ns, between rising edges
  stimulus: process
  begin
    rst <= '1'; d <= '1';
    wait for 20 ns;
    assert q = '0' report "FAIL: reset did not clear q"
      severity error;
    rst <= '0';
    wait for 10 ns;
    assert q = '1' report "FAIL: q did not copy d = 1"
      severity error;
    d <= '0';
    wait for 10 ns;
    assert q = '0' report "FAIL: q did not copy d = 0"
      severity error;
    d <= '1';
    wait for 10 ns;
    rst <= '1';
    wait for 10 ns;
    assert q = '0' report "FAIL: reset did not clear q"
      severity error;
    rst <= '0';
    wait for 20 ns;
    report "DFF test finished";
    running <= false;   -- stop the clock: the run ends
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// D flip-flop with a synchronous reset
module dff (
  input  wire clk,
  input  wire rst,   // active high, acts on a clock edge
  input  wire d,
  output reg  q
);
  always @(posedge clk) begin
    if (rst)
      q <= 1'b0;
    else
      q <= d;
  end
endmodule
`,
        tb: `// Testbench with a clock generator and checks
\`timescale 1ns/1ps
module dff_tb;
  reg  clk = 0, rst = 0, d = 0;
  wire q;

  dff dut (.clk(clk), .rst(rst), .d(d), .q(q));

  // 100 MHz clock: 5 ns low, 5 ns high, rising at 5, 15, 25 ns
  always #5 clk = ~clk;

  // inputs change only on multiples of 10 ns, between rising edges
  initial begin
    rst = 1; d = 1;
    #20;
    if (q !== 1'b0) $display("FAIL: reset did not clear q");
    rst = 0;
    #10;
    if (q !== 1'b1) $display("FAIL: q did not copy d = 1");
    d = 0;
    #10;
    if (q !== 1'b0) $display("FAIL: q did not copy d = 0");
    d = 1;
    #10;
    rst = 1;
    #10;
    if (q !== 1'b0) $display("FAIL: reset did not clear q");
    rst = 0;
    #20;
    $display("DFF test finished");
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "counter4",
      title: "4-bit counter with enable",
      about: "An up counter checked by an independent model of itself.",
      time: 260,
      radix: {"count":"unsigned","dut.cnt":"unsigned","dut.count":"unsigned"},
      vhdl: {
        design: `-- 4-bit up counter with enable and synchronous reset
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity counter4 is
  port (
    clk, rst, en : in  std_logic;
    count        : out std_logic_vector(3 downto 0)
  );
end entity counter4;

architecture rtl of counter4 is
  signal cnt : unsigned(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        cnt <= (others => '0');
      elsif en = '1' then
        cnt <= cnt + 1;   -- 15 + 1 wraps around to 0
      end if;
    end if;
  end process;

  count <= std_logic_vector(cnt);
end architecture rtl;
`,
        tb: `-- Testbench: stimulus process plus an independent checker
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity counter4_tb is
end entity counter4_tb;

architecture sim of counter4_tb is
  signal clk          : std_logic := '0';
  signal rst, en      : std_logic := '0';
  signal count        : std_logic_vector(3 downto 0);
  signal running      : boolean := true;
begin
  dut: entity work.counter4
    port map (clk => clk, rst => rst, en => en, count => count);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
  begin
    rst <= '1';
    wait for 20 ns;          -- two clock edges in reset
    rst <= '0'; en <= '1';
    wait for 120 ns;         -- count for 12 cycles
    en <= '0';
    wait for 30 ns;          -- hold for 3 cycles
    en <= '1';
    wait for 80 ns;          -- 8 more: passes 15 and wraps
    running <= false;
    wait;
  end process;

  -- the checker keeps its own model of the count
  checker: process (clk)
    variable expected : integer := 0;
  begin
    if rising_edge(clk) then
      if rst = '1' then
        expected := 0;
      elsif en = '1' then
        expected := (expected + 1) mod 16;
      end if;
    elsif falling_edge(clk) then
      if to_integer(unsigned(count)) /= expected then
        report "FAIL: count is "
          & integer'image(to_integer(unsigned(count)))
          & ", expected " & integer'image(expected)
          severity error;
      end if;
    end if;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// 4-bit up counter with enable and synchronous reset
module counter4 (
  input  wire       clk,
  input  wire       rst,
  input  wire       en,
  output reg  [3:0] count
);
  always @(posedge clk) begin
    if (rst)
      count <= 4'd0;
    else if (en)
      count <= count + 4'd1;   // 15 + 1 wraps around to 0
  end
endmodule
`,
        tb: `// Testbench: stimulus block plus an independent checker
\`timescale 1ns/1ps
module counter4_tb;
  reg        clk = 0, rst = 0, en = 0;
  wire [3:0] count;
  integer    expected = 0;

  counter4 dut (.clk(clk), .rst(rst), .en(en), .count(count));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20;                     // two clock edges in reset
    rst = 0; en = 1;
    #120;                    // count for 12 cycles
    en = 0;
    #30;                     // hold for 3 cycles
    en = 1;
    #80;                     // 8 more: passes 15 and wraps
    $finish;
  end

  // the checker keeps its own model of the count
  always @(posedge clk)
    if (rst)
      expected = 0;
    else if (en)
      expected = (expected + 1) % 16;

  always @(negedge clk)
    if (count !== expected)
      $display("FAIL: count is %0d, expected %0d",
               count, expected);
endmodule
`,
      },
    },
    {
      id: "shift4",
      title: "Shift register",
      about: "Serial in, parallel out: shifts in a pattern and checks the result.",
      time: 120,
      vhdl: {
        design: `-- 4-bit shift register: serial in, parallel out
library ieee;
use ieee.std_logic_1164.all;

entity shift4 is
  port (
    clk, rst, din : in  std_logic;
    q             : out std_logic_vector(3 downto 0)
  );
end entity shift4;

architecture rtl of shift4 is
  signal r : std_logic_vector(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        r <= "0000";
      else
        -- shift left; din enters at the right
        r <= r(2 downto 0) & din;
      end if;
    end if;
  end process;

  q <= r;
end architecture rtl;
`,
        tb: `-- Testbench: shifts in a bit pattern, then checks q
library ieee;
use ieee.std_logic_1164.all;

entity shift4_tb is
end entity shift4_tb;

architecture sim of shift4_tb is
  constant pattern : std_logic_vector(7 downto 0) := "10110000";
  signal clk          : std_logic := '0';
  signal rst, din     : std_logic := '0';
  signal q            : std_logic_vector(3 downto 0);
  signal running      : boolean := true;
begin
  dut: entity work.shift4
    port map (clk => clk, rst => rst, din => din, q => q);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
  begin
    rst <= '1';
    wait for 20 ns;
    rst <= '0';
    for i in 7 downto 0 loop     -- leftmost bit first
      din <= pattern(i);
      wait for 10 ns;            -- one rising edge
      if i = 4 then
        assert q = "1011"
          report "FAIL: q should be 1011 after four bits"
          severity error;
      end if;
    end loop;
    assert q = "0000" report "FAIL: q should be 0000 at the end"
      severity error;
    report "Shift test finished";
    running <= false;
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// 4-bit shift register: serial in, parallel out
module shift4 (
  input  wire       clk,
  input  wire       rst,
  input  wire       din,
  output reg  [3:0] q
);
  always @(posedge clk) begin
    if (rst)
      q <= 4'b0000;
    else
      // shift left; din enters at the right
      q <= {q[2:0], din};
  end
endmodule
`,
        tb: `// Testbench: shifts in a bit pattern, then checks q
\`timescale 1ns/1ps
module shift4_tb;
  reg  [7:0] pattern = 8'b1011_0000;
  reg        clk = 0, rst = 0, din = 0;
  wire [3:0] q;
  integer    i;

  shift4 dut (.clk(clk), .rst(rst), .din(din), .q(q));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20 rst = 0;
    for (i = 7; i >= 0; i = i - 1) begin   // leftmost bit first
      din = pattern[i];
      #10;                                 // one rising edge
      if (i == 4 && q !== 4'b1011)
        $display("FAIL: q should be 1011 after four bits");
    end
    if (q !== 4'b0000)
      $display("FAIL: q should be 0000 at the end");
    $display("Shift test finished");
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "fsm",
      title: "State machine: 101 detector",
      about: "A Moore state machine that spots the pattern 1-0-1 in a bit stream.",
      time: 200,
      radix: {"dut.state":"unsigned"},
      vhdl: {
        design: `-- Moore state machine that spots the bit pattern 1-0-1
-- in a serial input. Overlaps count: 10101 holds two.
library ieee;
use ieee.std_logic_1164.all;

entity detect101 is
  port (
    clk, rst, x : in  std_logic;
    found       : out std_logic
  );
end entity detect101;

architecture rtl of detect101 is
  type state_t is (IDLE, GOT1, GOT10, GOT101);
  signal state : state_t;
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        state <= IDLE;
      else
        case state is
          when IDLE =>
            if x = '1' then state <= GOT1; end if;
          when GOT1 =>
            if x = '0' then state <= GOT10; end if;
          when GOT10 =>
            if x = '1' then state <= GOT101;
            else state <= IDLE; end if;
          when GOT101 =>
            if x = '1' then state <= GOT1;
            else state <= GOT10; end if;
        end case;
      end if;
    end if;
  end process;

  -- Moore output: depends on the state only
  found <= '1' when state = GOT101 else '0';
end architecture rtl;
`,
        tb: `-- Testbench: feeds a bit stream and predicts the output
library ieee;
use ieee.std_logic_1164.all;

entity detect101_tb is
end entity detect101_tb;

architecture sim of detect101_tb is
  constant stream : std_logic_vector(0 to 15)
    := "0101101001010110";
  signal clk          : std_logic := '0';
  signal rst, x       : std_logic := '0';
  signal found        : std_logic;
  signal running      : boolean := true;
begin
  dut: entity work.detect101
    port map (clk => clk, rst => rst, x => x, found => found);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
    variable last3  : std_logic_vector(2 downto 0) := "000";
    variable errors : integer := 0;
  begin
    rst <= '1';
    wait for 20 ns;
    rst <= '0';
    for i in 0 to 15 loop
      x <= stream(i);
      wait for 10 ns;                 -- one rising edge
      last3 := last3(1 downto 0) & stream(i);
      if (found = '1') /= (last3 = "101") then
        report "FAIL: wrong output after bit "
          & integer'image(i) severity error;
        errors := errors + 1;
      end if;
    end loop;
    report "Detector test done: " & integer'image(errors)
      & " errors";
    running <= false;
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// Moore state machine that spots the bit pattern 1-0-1
// in a serial input. Overlaps count: 10101 holds two.
module detect101 (
  input  wire clk,
  input  wire rst,
  input  wire x,
  output wire found
);
  localparam IDLE = 2'd0, GOT1 = 2'd1,
             GOT10 = 2'd2, GOT101 = 2'd3;
  reg [1:0] state;

  always @(posedge clk) begin
    if (rst)
      state <= IDLE;
    else
      case (state)
        IDLE:   if (x)  state <= GOT1;
        GOT1:   if (!x) state <= GOT10;
        GOT10:  state <= x ? GOT101 : IDLE;
        GOT101: state <= x ? GOT1 : GOT10;
      endcase
  end

  // Moore output: depends on the state only
  assign found = (state == GOT101);
endmodule
`,
        tb: `// Testbench: feeds a bit stream and predicts the output
\`timescale 1ns/1ps
module detect101_tb;
  reg  [15:0] stream = 16'b0101101001010110;
  reg  [2:0]  last3 = 3'b000;
  reg         clk = 0, rst = 0, x = 0;
  wire        found;
  integer     i;
  integer     errors = 0;

  detect101 dut (.clk(clk), .rst(rst), .x(x), .found(found));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20 rst = 0;
    for (i = 15; i >= 0; i = i - 1) begin
      x = stream[i];
      #10;                            // one rising edge
      last3 = {last3[1:0], stream[i]};
      if (found !== (last3 == 3'b101)) begin
        $display("FAIL: wrong output after bit %0d", 15 - i);
        errors = errors + 1;
      end
    end
    $display("Detector test done: %0d errors", errors);
    $finish;
  end
endmodule
`,
      },
    },
    {
      id: "blinker",
      title: "LED blinker (clock divider)",
      about: "Divides the clock to blink an LED; the testbench measures the period.",
      time: 250,
      vhdl: {
        design: `-- LED blinker: a clock divider that toggles an output
-- every HALF clock cycles. On a 50 MHz board use
-- HALF => 25_000_000 for one blink per second; the
-- testbench uses a tiny value so the run stays short.
library ieee;
use ieee.std_logic_1164.all;

entity blinker is
  generic (HALF : positive := 4);
  port (
    clk, rst : in  std_logic;
    led      : out std_logic
  );
end entity blinker;

architecture rtl of blinker is
  signal count : integer range 0 to HALF - 1;
  signal state : std_logic;
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        count <= 0;
        state <= '0';
      elsif count = HALF - 1 then
        count <= 0;
        state <= not state;   -- toggle the LED
      else
        count <= count + 1;
      end if;
    end if;
  end process;

  led <= state;
end architecture rtl;
`,
        tb: `-- Testbench: measures the LED period
library ieee;
use ieee.std_logic_1164.all;

entity blinker_tb is
end entity blinker_tb;

architecture sim of blinker_tb is
  signal clk : std_logic := '0';
  signal rst : std_logic := '1';
  signal led : std_logic;
begin
  dut: entity work.blinker
    generic map (HALF => 4)
    port map (clk => clk, rst => rst, led => led);

  clk <= not clk after 5 ns;       -- 100 MHz, runs forever
  rst <= '0' after 20 ns;

  measure: process
    variable t1 : time;
  begin
    wait until rising_edge(led);
    t1 := now;
    wait until rising_edge(led);
    report "LED period = " & integer'image((now - t1) / 1 ns)
      & " ns";
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// LED blinker: a clock divider that toggles an output
// every HALF clock cycles. On a 50 MHz board use
// HALF = 25_000_000 for one blink per second; the
// testbench uses a tiny value so the run stays short.
module blinker #(
  parameter HALF = 4
) (
  input  wire clk,
  input  wire rst,
  output reg  led
);
  reg [24:0] count;   // wide enough for 25,000,000

  always @(posedge clk) begin
    if (rst) begin
      count <= 0;
      led   <= 1'b0;
    end else if (count == HALF - 1) begin
      count <= 0;
      led   <= ~led;      // toggle the LED
    end else
      count <= count + 1;
  end
endmodule
`,
        tb: `// Testbench: measures the LED period
\`timescale 1ns/1ps
module blinker_tb;
  reg     clk = 0, rst = 1;
  wire    led;
  integer t1;

  blinker #(.HALF(4)) dut (.clk(clk), .rst(rst), .led(led));

  always #5 clk = ~clk;            // 100 MHz, runs forever
  initial #20 rst = 0;

  initial begin
    @(posedge led) t1 = $time;
    @(posedge led);
    $display("LED period = %0d ns", $time - t1);
  end
endmodule
`,
      },
    },
    {
      id: "buggy",
      title: "Buggy decade counter",
      about: "A counter with a deliberate bug. Run it, read the waveform and fix it.",
      time: 300,
      radix: {"digit":"unsigned","dut.cnt":"unsigned","dut.digit":"unsigned"},
      vhdl: {
        design: `-- Decade counter for one digit of a clock display.
-- It should count 0, 1, 2 ... 9, 0, 1 ... but it has a bug:
-- run the testbench and find it in the waveform.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity decade is
  port (
    clk, rst : in  std_logic;
    digit    : out std_logic_vector(3 downto 0)
  );
end entity decade;

architecture rtl of decade is
  signal cnt : unsigned(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        cnt <= (others => '0');
      elsif cnt = 10 then  -- last digit: start again
        cnt <= (others => '0');
      else
        cnt <= cnt + 1;
      end if;
    end if;
  end process;

  digit <= std_logic_vector(cnt);
end architecture rtl;
`,
        tb: `-- Self-checking testbench for the decade counter
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity decade_tb is
end entity decade_tb;

architecture sim of decade_tb is
  signal clk     : std_logic := '0';
  signal rst     : std_logic := '1';
  signal digit   : std_logic_vector(3 downto 0);
  signal running : boolean := true;
begin
  dut: entity work.decade
    port map (clk => clk, rst => rst, digit => digit);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
  begin
    wait for 20 ns;
    rst <= '0';
    wait for 250 ns;               -- 25 clock cycles
    running <= false;
    wait;
  end process;

  -- every value must be a decimal digit, and after 9
  -- must come 0
  checker: process (clk)
    variable prev : integer := 0;
    variable now_d : integer;
  begin
    if falling_edge(clk) and rst = '0' then
      now_d := to_integer(unsigned(digit));
      if now_d > 9 then
        report "FAIL: digit = " & integer'image(now_d)
          severity error;
      elsif prev = 9 and now_d /= 0 then
        report "FAIL: 9 was not followed by 0"
          severity error;
      end if;
      prev := now_d;
    end if;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// Decade counter for one digit of a clock display.
// It should count 0, 1, 2 ... 9, 0, 1 ... but it has a bug:
// run the testbench and find it in the waveform.
module decade (
  input  wire       clk,
  input  wire       rst,
  output reg  [3:0] digit
);
  always @(posedge clk) begin
    if (rst)
      digit <= 4'd0;
    else if (digit == 4'd10)  // last digit: start again
      digit <= 4'd0;
    else
      digit <= digit + 4'd1;
  end
endmodule
`,
        tb: `// Self-checking testbench for the decade counter
\`timescale 1ns/1ps
module decade_tb;
  reg        clk = 0, rst = 1;
  wire [3:0] digit;
  integer    prev = 0;

  decade dut (.clk(clk), .rst(rst), .digit(digit));

  always #5 clk = ~clk;

  initial begin
    #20 rst = 0;
    #250;                          // 25 clock cycles
    $finish;
  end

  // every value must be a decimal digit, and after 9
  // must come 0
  always @(negedge clk)
    if (!rst) begin
      if (digit > 9)
        $display("FAIL: digit = %0d", digit);
      else if (prev == 9 && digit != 0)
        $display("FAIL: 9 was not followed by 0");
      prev = digit;
    end
endmodule
`,
      },
    },
    {
      id: "swap",
      title: "Blocking vs non-blocking",
      about: "Two ways to swap two registers: only one of them works.",
      time: 80,
      vhdl: {
        design: `-- Swapping two registers: signals versus variables
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity swap is
  port (
    clk, load : in  std_logic;
    p, q      : out unsigned(3 downto 0);  -- signals
    r, s      : out unsigned(3 downto 0)   -- variables
  );
end entity swap;

architecture rtl of swap is
  signal sp, sq : unsigned(3 downto 0);
begin
  -- signals: every right-hand side uses the old values,
  -- so the two really swap on each clock edge
  with_signals: process (clk)
  begin
    if rising_edge(clk) then
      if load = '1' then
        sp <= to_unsigned(3, 4);
        sq <= to_unsigned(5, 4);
      else
        sp <= sq;
        sq <= sp;
      end if;
    end if;
  end process;
  p <= sp;
  q <= sq;

  -- variables change at once, so the second line
  -- reads the value the first line has just written
  with_variables: process (clk)
    variable vr, vs : unsigned(3 downto 0);
  begin
    if rising_edge(clk) then
      if load = '1' then
        vr := to_unsigned(3, 4);
        vs := to_unsigned(5, 4);
      else
        vr := vs;
        vs := vr;
      end if;
      r <= vr;
      s <= vs;
    end if;
  end process;
end architecture rtl;
`,
        tb: `-- Testbench: load 3 and 5, then let both try to swap
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity swap_tb is
end entity swap_tb;

architecture sim of swap_tb is
  signal clk        : std_logic := '0';
  signal load       : std_logic := '1';
  signal p, q, r, s : unsigned(3 downto 0);
begin
  dut: entity work.swap
    port map (clk => clk, load => load,
              p => p, q => q, r => r, s => s);

  clk  <= not clk after 5 ns;
  load <= '0' after 10 ns;

  watch: process (clk)
  begin
    if falling_edge(clk) then
      report "p=" & integer'image(to_integer(p))
        & " q=" & integer'image(to_integer(q))
        & "   r=" & integer'image(to_integer(r))
        & " s=" & integer'image(to_integer(s));
    end if;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// Swapping two registers: non-blocking versus blocking
module swap (
  input  wire       clk,
  input  wire       load,
  output reg  [3:0] p, q,   // non-blocking <=
  output reg  [3:0] r, s    // blocking =
);
  // non-blocking: every right-hand side uses the old
  // values, so the two really swap on each clock edge
  always @(posedge clk) begin
    if (load) begin
      p <= 4'd3;
      q <= 4'd5;
    end else begin
      p <= q;
      q <= p;
    end
  end

  // blocking: r changes at once, so the second line
  // reads the value the first line has just written
  always @(posedge clk) begin
    if (load) begin
      r = 4'd3;
      s = 4'd5;
    end else begin
      r = s;
      s = r;
    end
  end
endmodule
`,
        tb: `// Testbench: load 3 and 5, then let both try to swap
\`timescale 1ns/1ps
module swap_tb;
  reg        clk = 0, load = 1;
  wire [3:0] p, q, r, s;

  swap dut (.clk(clk), .load(load),
            .p(p), .q(q), .r(r), .s(s));

  always #5 clk = ~clk;
  initial #10 load = 0;

  always @(negedge clk)
    $display("p=%0d q=%0d   r=%0d s=%0d", p, q, r, s);
endmodule
`,
      },
    },
    {
      id: "tristate",
      title: "Shared bus: Z and X",
      about: "Two drivers on one bus show high impedance (Z) and conflicts (X).",
      time: 60,
      vhdl: {
        design: `-- Two drivers share one 4-bit bus. A driver that is
-- switched off outputs 'Z' (high impedance).
library ieee;
use ieee.std_logic_1164.all;

entity shared_bus is
  port (
    en_a, en_b : in  std_logic;
    a, b       : in  std_logic_vector(3 downto 0);
    data       : out std_logic_vector(3 downto 0);
    parity     : out std_logic
  );
end entity shared_bus;

architecture rtl of shared_bus is
  signal bus_lines : std_logic_vector(3 downto 0);
begin
  bus_lines <= a when en_a = '1' else "ZZZZ";   -- driver A
  bus_lines <= b when en_b = '1' else "ZZZZ";   -- driver B
  data <= bus_lines;
  -- unknown bits spread: X xor 1 is X
  parity <= bus_lines(3) xor bus_lines(2)
            xor bus_lines(1) xor bus_lines(0);
end architecture rtl;
`,
        tb: `-- Testbench: none, one, the other, then both drivers on
library ieee;
use ieee.std_logic_1164.all;

entity shared_bus_tb is
end entity shared_bus_tb;

architecture sim of shared_bus_tb is
  signal en_a, en_b : std_logic := '0';
  signal a          : std_logic_vector(3 downto 0) := "0101";
  signal b          : std_logic_vector(3 downto 0) := "0011";
  signal data       : std_logic_vector(3 downto 0);
  signal parity     : std_logic;
begin
  dut: entity work.shared_bus
    port map (en_a => en_a, en_b => en_b, a => a, b => b,
              data => data, parity => parity);

  stimulus: process
  begin
    wait for 10 ns;
    report "both off:  data = " & to_string(data);
    en_a <= '1';
    wait for 10 ns;
    report "A on:      data = " & to_string(data);
    en_a <= '0'; en_b <= '1';
    wait for 10 ns;
    report "B on:      data = " & to_string(data);
    en_a <= '1';
    wait for 10 ns;
    report "both on:   data = " & to_string(data);
    en_a <= '0'; en_b <= '0';
    wait for 10 ns;
    wait;
  end process;
end architecture sim;
`,
      },
      verilog: {
        design: `// Two drivers share one 4-bit bus. A driver that is
// switched off outputs z (high impedance).
module shared_bus (
  input  wire       en_a,
  input  wire       en_b,
  input  wire [3:0] a,
  input  wire [3:0] b,
  output wire [3:0] data,
  output wire       parity
);
  wire [3:0] bus_lines;
  assign bus_lines = en_a ? a : 4'bzzzz;   // driver A
  assign bus_lines = en_b ? b : 4'bzzzz;   // driver B
  assign data = bus_lines;
  // unknown bits spread: x ^ 1 is x
  assign parity = ^bus_lines;
endmodule
`,
        tb: `// Testbench: none, one, the other, then both drivers on
\`timescale 1ns/1ps
module shared_bus_tb;
  reg        en_a = 0, en_b = 0;
  reg  [3:0] a = 4'b0101, b = 4'b0011;
  wire [3:0] data;
  wire       parity;

  shared_bus dut (.en_a(en_a), .en_b(en_b), .a(a), .b(b),
                  .data(data), .parity(parity));

  initial begin
    #10 $display("both off:  data = %b", data);
    en_a = 1;
    #10 $display("A on:      data = %b", data);
    en_a = 0; en_b = 1;
    #10 $display("B on:      data = %b", data);
    en_a = 1;
    #10 $display("both on:   data = %b", data);
    en_a = 0; en_b = 0;
    #10 $finish;
  end
endmodule
`,
      },
    },
  ];
  H.example = (id) => H.examples.find((e) => e.id === id) || null;
})();
