-- Self-checking testbench for the 4-to-1 multiplexer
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
