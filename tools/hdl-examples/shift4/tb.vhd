-- Testbench: shifts in a bit pattern, then checks q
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
