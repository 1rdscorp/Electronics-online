-- Exhaustive, self-checking testbench: all 512 inputs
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
